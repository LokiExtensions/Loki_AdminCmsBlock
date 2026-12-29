<?php declare(strict_types=1);

namespace Loki\AdminCmsBlock\Test\Integration\Controller\Adminhtml;

use Loki\AdminComponents\UiComponent\FormDefinitionProvider;
use Magento\Cms\Api\BlockRepositoryInterface;
use Magento\Cms\Model\ResourceModel\Block\Collection;
use Magento\Framework\Message\MessageInterface;
use Magento\Store\Model\StoreManagerInterface;
use Magento\TestFramework\Fixture\AppArea;
use Magento\TestFramework\Fixture\AppIsolation;
use Magento\TestFramework\Fixture\DbIsolation;
use PHPUnit\Framework\Attributes\DataProvider;

#[AppArea('adminhtml')]
#[AppIsolation(true)]
#[DbIsolation(true)]
class ContentRoundTripTest extends AbstractCmsMutationTestCase
{
    private const CONFLICT_MESSAGE = 'A block identifier with the same properties already exists in the selected store.';

    public function testHtmlAndDirectivesSurviveTitleOnlySave(): void
    {
        $this->assertTitleOnlyRoundTrip(
            '<section class="promo"><h2>Café &amp; tea</h2><p title="A &quot;quote&quot;">'
            . '{{config path="general/store_information/name"}}'
            . '<a href="{{store url=\'sale\'}}">Sale</a>'
            . '<img src="{{media url=\'wysiwyg/banner.jpg\'}}" alt="Banner">'
            . '{{widget type="Magento\Cms\Block\Widget\Block" block_id="999999999"}}</p></section>'
        );
    }

    public function testPageBuilderMarkupSurvivesTitleOnlySave(): void
    {
        $this->assertTitleOnlyRoundTrip(
            '<style>#html-body [data-pb-style=AB12]{display:flex;flex-direction:column}</style>'
            . '<div data-content-type="row" data-appearance="contained" data-element="main">'
            . '<div data-enable-parallax="0" data-background-images="{}" data-pb-style="AB12">'
            . '<div data-content-type="text" data-appearance="default" data-element="main">'
            . '<p>PageBuilder &amp; {{config path="general/store_information/name"}}</p>'
            . '</div></div></div>'
        );
    }

    public static function editorContentProvider(): array
    {
        return [
            'empty' => [''],
            'unicode' => ['<p>Café 零</p>'],
            'entities' => ['<p>&amp; &quot; &lt;b&gt;</p>'],
            'newlines and comment' => ["<p>one</p>\n\n<!-- retained -->\n<p>two</p>"],
            'repeated directives' => [str_repeat('{{store url="contact"}}', 5)],
        ];
    }

    /**
     * @dataProvider editorContentProvider
     */
    #[DataProvider('editorContentProvider')]
    public function testStoredContentSurvivesTitleOnlySave(string $content): void
    {
        $this->assertTitleOnlyRoundTrip($content);
    }

    public function testDuplicatePreservesContentAndStoresButDisablesTheCopy(): void
    {
        $block = $this->createBlock('<p>{{media url="wysiwyg/duplicate.jpg"}}</p>');
        [$url, $data] = $this->openLokiForm($block);
        $data['back'] = 'duplicate';
        $this->postTo($url, $data);
        $this->assertSessionMessages($this->containsEqual('You duplicated the block.'));

        $copies = $this->_objectManager->create(Collection::class)
            ->addFieldToFilter('identifier', ['like' => $block->getIdentifier() . '-%']);
        self::assertSame(1, $copies->getSize());
        $copy = $this->reloadBlock((int)$copies->getFirstItem()->getId());
        self::assertNotSame((int)$block->getId(), (int)$copy->getId());
        self::assertSame($block->getContent(), $copy->getContent());
        self::assertSame($block->getTitle(), $copy->getTitle());
        self::assertSame(0, (int)$copy->getIsActive());
        self::assertSame([0], array_map('intval', $copy->getStores()));
        self::assertSame(1, (int)$this->reloadBlock((int)$block->getId())->getIsActive());
    }

    #[DbIsolation(false)]
    public function testConflictingIdentifierKeepsSubmittedDataInTheLokiForm(): void
    {
        $blocks = [];

        try {
            $blocks[] = $existing = $this->createBlock();
            $blocks[] = $block = $this->createBlock('<p>Persisted before conflict</p>');
            [$url, $data] = $this->openLokiForm($block);
            $data['identifier'] = $existing->getIdentifier();
            $data['title'] = 'Unsaved title retained';
            $data['content'] = '<p>Unsaved {{media url="wysiwyg/retry.jpg"}}</p>';
            $this->postTo($url, $data);
            $this->assertRedirect();
            $this->assertSessionMessages($this->containsEqual(self::CONFLICT_MESSAGE), MessageInterface::TYPE_ERROR);

            $saved = $this->reloadBlock((int)$block->getId());
            self::assertSame($block->getIdentifier(), $saved->getIdentifier());
            self::assertSame($block->getContent(), $saved->getContent());

            $this->resetHttpState();
            $this->getRequest()->setParam('block_id', $block->getId());
            $recovered = $this->_objectManager->create(FormDefinitionProvider::class)
                ->getData('cms_block_form', $block->getId(), 'cms/block');
            self::assertSame($data['title'], $recovered['title']);
            self::assertSame($data['content'], $recovered['content']);
            self::assertSame($data['identifier'], $recovered['identifier']);
        } finally {
            $repository = $this->_objectManager->get(BlockRepositoryInterface::class);
            foreach ($blocks as $createdBlock) {
                $repository->delete($createdBlock);
            }
        }
    }

    public function testStoreSpecificAssignmentPersistsAndRejectsAnIdentifierUsedInThatStore(): void
    {
        $storeId = (int)$this->_objectManager->get(StoreManagerInterface::class)->getDefaultStoreView()->getId();
        $block = $this->createBlock();
        [$url, $data] = $this->openLokiForm($block);
        $data['stores'] = [$storeId];
        $data['store_id'] = [$storeId];
        $this->postTo($url, $data);
        $this->assertSessionMessages($this->containsEqual('You saved the block.'));
        self::assertSame([$storeId], array_map('intval', $this->reloadBlock((int)$block->getId())->getStores()));

        $other = $this->createBlock('<p>Same store</p>', [$storeId]);
        $data['identifier'] = $other->getIdentifier();
        $this->postTo($url, $data);
        $this->assertSessionMessages($this->containsEqual(self::CONFLICT_MESSAGE), MessageInterface::TYPE_ERROR);
        self::assertSame($block->getIdentifier(), $this->reloadBlock((int)$block->getId())->getIdentifier());
    }

    private function assertTitleOnlyRoundTrip(string $content): void
    {
        $block = $this->createBlock($content);
        [$url, $data] = $this->openLokiForm($block);
        $data['title'] = 'Title changed without opening the editor';
        $this->postTo($url, $data);
        $this->assertSessionMessages($this->containsEqual('You saved the block.'));

        $saved = $this->reloadBlock((int)$block->getId());
        self::assertSame($data['title'], $saved->getTitle());
        self::assertSame($content, $saved->getContent());
        self::assertSame($block->getIdentifier(), $saved->getIdentifier());
        self::assertSame([0], array_map('intval', $saved->getStores()));
    }
}
