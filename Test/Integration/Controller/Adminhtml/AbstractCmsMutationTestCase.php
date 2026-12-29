<?php declare(strict_types=1);

namespace Loki\AdminCmsBlock\Test\Integration\Controller\Adminhtml;

use DOMDocument;
use DOMXPath;
use Loki\AdminComponents\UiComponent\FormDefinitionProvider;
use Magento\Backend\Model\UrlInterface;
use Magento\Cms\Api\BlockRepositoryInterface;
use Magento\Cms\Model\Block;
use Magento\Framework\App\Request\DataPersistorInterface;
use Magento\Framework\Data\Form\FormKey;
use Magento\Framework\Message\ManagerInterface;
use Magento\TestFramework\TestCase\AbstractBackendController;

abstract class AbstractCmsMutationTestCase extends AbstractBackendController
{
    protected function setUp(): void
    {
        parent::setUp();
        $this->resource = 'Magento_Cms::block';
        $this->uri = 'backend/loki_cms_block/index/form';
        $this->_objectManager->get(DataPersistorInterface::class)->clear('cms_block');
    }

    protected function tearDown(): void
    {
        $this->_objectManager->get(DataPersistorInterface::class)->clear('cms_block');
        parent::tearDown();
    }

    /**
     * Reset the route of the previous dispatch and keep secret keys off for URL instances created since setUp()
     */
    public function dispatch($uri)
    {
        $path = (string)preg_replace('~^/?index\.php(?=/|$)~', '', (string)parse_url($uri, PHP_URL_PATH));
        $request = $this->getRequest();
        $request->clearParams();
        $request->setModuleName(null);
        $request->setControllerName(null);
        $request->setActionName(null);
        $request->setPathInfo('/' . ltrim($path, '/'));
        $this->_objectManager->get(UrlInterface::class)->turnOffSecretKey();
        parent::dispatch($uri);
    }

    protected function createBlock(string $content = '<p>Original content</p>', array $stores = [0]): Block
    {
        $block = $this->_objectManager->create(Block::class);
        $block->setData([
            'title' => 'Loki regression original',
            'identifier' => 'loki-regression-' . bin2hex(random_bytes(6)),
            'content' => $content,
            'is_active' => 1,
            'stores' => $stores,
        ]);
        $this->_objectManager->get(BlockRepositoryInterface::class)->save($block);

        return $block;
    }

    protected function reloadBlock(int $id): Block
    {
        return $this->_objectManager->create(Block::class)->load($id);
    }

    protected function openLokiForm(Block $block): array
    {
        $this->resetHttpState();
        $this->dispatch($this->uri . '/block_id/' . $block->getId());
        self::assertSame(200, $this->getResponse()->getHttpResponseCode());
        $body = html_entity_decode(str_replace('\\/', '/', (string)$this->getResponse()->getBody()));
        self::assertStringContainsString('LokiAdminUiFormComponent', $body);
        self::assertStringContainsString('/cms/block/save/', $body);
        self::assertSame((string)$block->getContent(), $this->getRenderedFormData()['item']['content']);

        $provider = $this->_objectManager->create(FormDefinitionProvider::class);
        $url = $provider->get('cms_block_form', 'cms/block')->getSubmitUrl();
        self::assertStringContainsString('/cms/block/save/', $url);
        $data = $provider->getData('cms_block_form', $block->getId(), 'cms/block');
        self::assertSame((string)$block->getContent(), $data['content']);

        return [$url, $data];
    }

    protected function getRenderedFormData(): array
    {
        $document = new DOMDocument();
        self::assertTrue($document->loadHTML(
            (string)$this->getResponse()->getBody(),
            LIBXML_NONET | LIBXML_NOERROR | LIBXML_NOWARNING
        ));
        $nodes = (new DOMXPath($document))->query(
            '//*[@x-data="LokiAdminUiFormComponent"]/data[@x-ref="initialData"]'
        );
        self::assertSame(1, $nodes->length);

        return json_decode($nodes->item(0)->textContent, true, 512, JSON_THROW_ON_ERROR);
    }

    protected function postTo(string $url, array $data, bool $validFormKey = true): void
    {
        $this->resetHttpState();
        $data['form_key'] = $validFormKey
            ? $this->_objectManager->get(FormKey::class)->getFormKey()
            : 'invalid-loki-regression-form-key';
        $this->getRequest()->setMethod('POST')->setPostValue($data);
        $this->dispatch((string)parse_url($url, PHP_URL_PATH));
    }

    protected function assertDispatchedToCmsBlockAction(string $action): void
    {
        self::assertSame('cms', $this->getRequest()->getModuleName());
        self::assertSame('block', $this->getRequest()->getControllerName());
        self::assertSame(strtolower($action), strtolower((string)$this->getRequest()->getActionName()));
    }

    protected function resetHttpState(): void
    {
        $this->getRequest()->setPostValue([]);
        $this->getRequest()->setQueryValue([]);
        $this->getRequest()->setMethod('GET');
        $this->getResponse()->clearBody();
        $this->getResponse()->clearHeaders();
        $this->getResponse()->setHttpResponseCode(200);
        $this->_objectManager->get(ManagerInterface::class)->getMessages(true);
    }
}
