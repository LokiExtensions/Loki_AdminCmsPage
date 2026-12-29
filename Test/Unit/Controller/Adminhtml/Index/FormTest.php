<?php declare(strict_types=1);

namespace Loki\AdminCmsPage\Test\Unit\Controller\Adminhtml\Index;

use Loki\AdminCmsPage\Controller\Adminhtml\Index\Form;
use Magento\Backend\App\Action\Context;
use Magento\Backend\Model\View\Result\Page;
use Magento\Cms\Api\Data\PageInterface;
use Magento\Cms\Api\PageRepositoryInterface;
use Magento\Framework\App\RequestInterface;
use Magento\Framework\Controller\Result\Redirect;
use Magento\Framework\Controller\Result\RedirectFactory;
use Magento\Framework\Controller\ResultFactory;
use Magento\Framework\Exception\NoSuchEntityException;
use Magento\Framework\Message\ManagerInterface;
use Magento\Framework\View\Page\Config;
use Magento\Framework\View\Page\Title;
use PHPUnit\Framework\TestCase;

class FormTest extends TestCase
{
    public function testZeroIdRendersNewPageWithoutReadingRepository(): void
    {
        $this->assertNewPage(0);
    }

    public function testNegativeIdRendersNewPageWithoutReadingRepository(): void
    {
        $this->assertNewPage(-1);
    }

    public function testExistingPageSuppliesTheAuthoringTitle(): void
    {
        $page = $this->createStub(PageInterface::class);
        $page->method('getTitle')->willReturn('Existing authoring title');
        $repository = $this->createMock(PageRepositoryInterface::class);
        $repository->expects($this->once())->method('getById')->with(42)->willReturn($page);

        $this->assertRenderedPage(42, $repository, 'Existing authoring title');
    }

    public function testMissingPageRedirectsWithoutRenderingAnAuthoringForm(): void
    {
        $request = $this->createStub(RequestInterface::class);
        $request->method('getParam')->with('page_id')->willReturn(42);
        $repository = $this->createMock(PageRepositoryInterface::class);
        $repository->expects($this->once())->method('getById')->with(42)
            ->willThrowException(new NoSuchEntityException());
        $redirect = $this->createMock(Redirect::class);
        $redirect->expects($this->once())->method('setPath')->with('*/*/index')->willReturnSelf();
        $redirectFactory = $this->createMock(RedirectFactory::class);
        $redirectFactory->expects($this->once())->method('create')->willReturn($redirect);
        $factory = $this->createMock(ResultFactory::class);
        $factory->expects($this->never())->method('create');
        $messages = $this->createMock(ManagerInterface::class);
        $messages->expects($this->once())->method('addErrorMessage')
            ->with($this->callback(static fn ($message): bool => (string)$message === 'This page no longer exists.'));
        $context = $this->createStub(Context::class);
        $context->method('getRequest')->willReturn($request);
        $context->method('getResultFactory')->willReturn($factory);
        $context->method('getResultRedirectFactory')->willReturn($redirectFactory);
        $context->method('getMessageManager')->willReturn($messages);

        $this->assertSame($redirect, (new Form($context, $repository))->execute());
    }

    protected function assertNewPage(int $pageId): void
    {
        $repository = $this->createMock(PageRepositoryInterface::class);
        $repository->expects($this->never())->method('getById');

        $this->assertRenderedPage($pageId, $repository, 'New Page');
    }

    private function assertRenderedPage(int $pageId, PageRepositoryInterface $repository, string $expectedTitle): void
    {
        $request = $this->createMock(RequestInterface::class);
        $request->expects($this->once())->method('getParam')->with('page_id')->willReturn($pageId);
        $titles = [];
        $title = $this->createMock(Title::class);
        $title->expects($this->exactly(2))->method('prepend')->willReturnCallback(
            static function ($value) use (&$titles, $title) {
                $titles[] = (string)$value;
                return $title;
            }
        );
        $config = $this->createStub(Config::class);
        $config->method('getTitle')->willReturn($title);
        $result = $this->createMock(Page::class);
        $result->expects($this->once())->method('setActiveMenu')->with('Loki_AdminCmsPage::pages')->willReturnSelf();
        $result->method('getConfig')->willReturn($config);
        $factory = $this->createMock(ResultFactory::class);
        $factory->expects($this->once())->method('create')->with('page')->willReturn($result);
        $context = $this->createStub(Context::class);
        $context->method('getRequest')->willReturn($request);
        $context->method('getResultFactory')->willReturn($factory);

        $this->assertSame($result, (new Form($context, $repository))->execute());
        $this->assertSame(['Pages', $expectedTitle], $titles);
    }
}
