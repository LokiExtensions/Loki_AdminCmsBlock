<?php declare(strict_types=1);

namespace Loki\AdminCmsBlock\Test\Unit\Controller\Adminhtml\Index;

use Loki\AdminCmsBlock\Controller\Adminhtml\Index\Form;
use Magento\Backend\App\Action\Context;
use Magento\Backend\Model\View\Result\Redirect;
use Magento\Backend\Model\View\Result\RedirectFactory;
use Magento\Cms\Api\BlockRepositoryInterface;
use Magento\Cms\Api\Data\BlockInterface;
use Magento\Framework\App\RequestInterface;
use Magento\Framework\Controller\ResultFactory;
use Magento\Framework\Exception\NoSuchEntityException;
use Magento\Framework\Message\ManagerInterface;
use Magento\Framework\View\Page\Config;
use Magento\Framework\View\Page\Title;
use Magento\Framework\View\Result\Page;
use PHPUnit\Framework\TestCase;

class FormTest extends TestCase
{
    public function testNewBlockDoesNotLookUpABlock(): void
    {
        $repository = $this->createMock(BlockRepositoryInterface::class);
        $repository->expects(self::never())->method('getById');
        $titles = [];

        $this->createController(null, $repository, $titles)->execute();

        self::assertSame(['New Block', 'Blocks'], $titles);
    }

    public function testExistingBlockTitleIsShown(): void
    {
        $block = $this->createMock(BlockInterface::class);
        $block->method('getTitle')->willReturn('Footer links');
        $repository = $this->createMock(BlockRepositoryInterface::class);
        $repository->expects(self::once())->method('getById')->with(self::identicalTo(5))->willReturn($block);
        $titles = [];

        $this->createController('5', $repository, $titles)->execute();

        self::assertSame(['Footer links', 'Blocks'], $titles);
    }

    public function testBlockWithoutATitleShowsAnEmptyTitle(): void
    {
        $repository = $this->createMock(BlockRepositoryInterface::class);
        $repository->method('getById')->willReturn($this->createMock(BlockInterface::class));
        $titles = [];

        $this->createController('5', $repository, $titles)->execute();

        self::assertSame(['', 'Blocks'], $titles);
    }

    public function testMissingBlockRedirectsToTheGridWithAnError(): void
    {
        $repository = $this->createMock(BlockRepositoryInterface::class);
        $repository->method('getById')->willThrowException(new NoSuchEntityException());
        $redirect = $this->createMock(Redirect::class);
        $redirect->expects(self::once())->method('setPath')->with('*/*/index')->willReturnSelf();
        $messageManager = $this->createMock(ManagerInterface::class);
        $messageManager->expects(self::once())->method('addErrorMessage');
        $titles = [];

        $controller = $this->createController('999', $repository, $titles, $redirect, $messageManager);

        self::assertSame($redirect, $controller->execute());
        self::assertSame([], $titles);
    }

    private function createController(
        ?string $blockId,
        BlockRepositoryInterface $repository,
        array &$titles,
        ?Redirect $redirect = null,
        ?ManagerInterface $messageManager = null
    ): Form {
        $request = $this->createMock(RequestInterface::class);
        $request->method('getParam')->with('block_id')->willReturn($blockId);

        $title = $this->createMock(Title::class);
        $title->method('prepend')->willReturnCallback(function (string $value) use (&$titles): void {
            array_unshift($titles, $value);
        });
        $config = $this->createMock(Config::class);
        $config->method('getTitle')->willReturn($title);
        $page = $this->getMockBuilder(Page::class)
            ->disableOriginalConstructor()
            ->onlyMethods(['getConfig'])
            ->addMethods(['setActiveMenu'])
            ->getMock();
        $page->method('getConfig')->willReturn($config);
        $page->expects($redirect === null ? self::once() : self::never())
            ->method('setActiveMenu')
            ->with('Loki_AdminCmsBlock::blocks');

        $resultFactory = $this->createMock(ResultFactory::class);
        $resultFactory->method('create')->willReturn($page);
        $redirectFactory = $this->createMock(RedirectFactory::class);
        $redirectFactory->method('create')->willReturn($redirect ?? $this->createMock(Redirect::class));

        $context = $this->createMock(Context::class);
        $context->method('getRequest')->willReturn($request);
        $context->method('getResultFactory')->willReturn($resultFactory);
        $context->method('getResultRedirectFactory')->willReturn($redirectFactory);
        $context->method('getMessageManager')->willReturn($messageManager ?? $this->createMock(ManagerInterface::class));

        return new Form($context, $repository);
    }
}
